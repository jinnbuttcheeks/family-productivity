package com.familyproductivity.huddle.updater

import androidx.core.content.FileProvider

/** Own subclass so this provider never clashes with another library's FileProvider entry. */
class UpdateFileProvider : FileProvider()
