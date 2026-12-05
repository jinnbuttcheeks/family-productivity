package com.familyproductivity.huddle.updater

import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import androidx.core.content.pm.PackageInfoCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Downloads a release APK from Huddle's own GitHub releases, checks its SHA-256 and package,
 * and hands it to the Android installer. Android itself refuses an APK signed with a different
 * key than the installed app, so only builds signed with Huddle's release key can install.
 */
class HuddleUpdaterModule : Module() {
  private val busy = AtomicBoolean(false)

  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("App isn't ready")

  override fun definition() = ModuleDefinition {
    Name("HuddleUpdater")
    Events("progress")

    AsyncFunction("info") {
      val info = packageInfo(context, context.packageName)
      mapOf(
        "versionName" to (info.versionName ?: ""),
        "versionCode" to PackageInfoCompat.getLongVersionCode(info).toDouble(),
        "canInstall" to canInstall()
      )
    }

    AsyncFunction("openInstallSettings") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + context.packageName))
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
    }

    AsyncFunction("downloadAndInstall") { url: String, sha256: String, promise: Promise ->
      if (!url.startsWith(ALLOWED_PREFIX) || url.contains("..")) {
        promise.reject("ERR_UPDATE_URL", "Update link isn't from Huddle's releases", null)
        return@AsyncFunction
      }
      if (!sha256.matches(Regex("[0-9a-fA-F]{64}"))) {
        promise.reject("ERR_UPDATE_CHECKSUM", "Missing checksum", null)
        return@AsyncFunction
      }
      if (!busy.compareAndSet(false, true)) {
        promise.reject("ERR_UPDATE_BUSY", "An update is already downloading", null)
        return@AsyncFunction
      }
      Thread {
        try {
          val file = updateFile()
          download(url, file)
          if (!digest(file).equals(sha256, ignoreCase = true)) {
            file.delete()
            throw Exception("Checksum didn't match, so the download was deleted")
          }
          verifyPackage(file)
          promise.resolve(mapOf("needsPermission" to !installOrAsk(file)))
        } catch (error: Exception) {
          promise.reject("ERR_UPDATE", error.message ?: "Update failed", error)
        } finally {
          busy.set(false)
        }
      }.start()
    }

    AsyncFunction("installDownloaded") { promise: Promise ->
      try {
        val file = updateFile()
        if (!file.exists()) throw Exception("No downloaded update")
        verifyPackage(file)
        promise.resolve(mapOf("needsPermission" to !installOrAsk(file)))
      } catch (error: Exception) {
        promise.reject("ERR_UPDATE", error.message ?: "Update failed", error)
      }
    }
  }

  private fun updateFile(): File {
    val dir = File(context.cacheDir, "updates")
    if (!dir.exists()) dir.mkdirs()
    return File(dir, FILE_NAME)
  }

  private fun canInstall(): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.O || context.packageManager.canRequestPackageInstalls()

  /** Opens the installer and returns true, or returns false when the user must allow installs first. */
  private fun installOrAsk(file: File): Boolean {
    if (!canInstall()) return false
    val uri = FileProvider.getUriForFile(context, context.packageName + ".huddleupdates", file)
    val intent = Intent(Intent.ACTION_VIEW)
    intent.setDataAndType(uri, "application/vnd.android.package-archive")
    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
    return true
  }

  private fun download(start: String, target: File) {
    var location = start
    var connection: HttpURLConnection? = null
    for (hop in 0 until 6) {
      val next = URL(location).openConnection() as HttpURLConnection
      next.instanceFollowRedirects = false
      next.connectTimeout = 15000
      next.readTimeout = 30000
      next.setRequestProperty("Accept", "application/octet-stream")
      val code = next.responseCode
      if (code in 300..399) {
        val header = next.getHeaderField("Location")
        next.disconnect()
        if (header == null) throw Exception("Download redirect had no location")
        val resolved = URL(URL(location), header)
        if (resolved.protocol != "https") throw Exception("Download left HTTPS")
        location = resolved.toString()
        continue
      }
      if (code != 200) {
        next.disconnect()
        throw Exception("Download failed (HTTP $code)")
      }
      connection = next
      break
    }
    if (connection == null) throw Exception("Download failed: too many redirects")
    val total = connection.contentLengthLong
    val partial = File(target.parentFile, "$FILE_NAME.part")
    try {
      connection.inputStream.use { input ->
        FileOutputStream(partial).use { output ->
          val buffer = ByteArray(64 * 1024)
          var done = 0L
          var lastPercent = -1
          while (true) {
            val read = input.read(buffer)
            if (read == -1) break
            output.write(buffer, 0, read)
            done += read
            if (total > 0) {
              val percent = (done * 100 / total).toInt()
              if (percent != lastPercent) {
                lastPercent = percent
                sendEvent("progress", mapOf("percent" to percent))
              }
            }
          }
        }
      }
    } finally {
      connection.disconnect()
    }
    if (target.exists()) target.delete()
    if (!partial.renameTo(target)) throw Exception("Couldn't save the update")
  }

  private fun digest(file: File): String {
    val md = MessageDigest.getInstance("SHA-256")
    FileInputStream(file).use { input ->
      val buffer = ByteArray(64 * 1024)
      while (true) {
        val read = input.read(buffer)
        if (read == -1) break
        md.update(buffer, 0, read)
      }
    }
    return md.digest().joinToString("") { "%02x".format(it) }
  }

  private fun verifyPackage(file: File) {
    val pm = context.packageManager
    @Suppress("DEPRECATION")
    val archive: PackageInfo = pm.getPackageArchiveInfo(file.absolutePath, 0)
      ?: throw Exception("Downloaded file isn't an app package")
    if (archive.packageName != context.packageName) throw Exception("Update is for a different app")
    val current = packageInfo(context, context.packageName)
    if (PackageInfoCompat.getLongVersionCode(archive) <= PackageInfoCompat.getLongVersionCode(current)) {
      throw Exception("Update isn't newer than this version")
    }
  }

  companion object {
    const val ALLOWED_PREFIX = "https://github.com/jinnbuttcheeks/family-productivity/releases/download/"
    const val FILE_NAME = "huddle-update.apk"

    @Suppress("DEPRECATION")
    fun packageInfo(context: Context, name: String): PackageInfo = context.packageManager.getPackageInfo(name, 0)
  }
}
