package expo.modules.pdf

import java.io.File
import java.net.URL

internal object PdfCache {
  private const val DIR_NAME = "ExpoPdfCache"

  fun dir(cacheRoot: File): File = File(cacheRoot, DIR_NAME)

  fun fetch(cacheRoot: File, url: String): File {
    val dir = dir(cacheRoot)
    if (!dir.exists()) dir.mkdirs()
    val dest = File(dir, url.hashCode().toUInt().toString() + ".pdf")
    if (dest.exists() && dest.length() > 0) return dest

    downloadAtomically(url, dest)
    return dest
  }

  private fun downloadAtomically(url: String, dest: File) {
    val partial = File.createTempFile("download", ".part", dest.parentFile)
    try {
      URL(url).openStream().use { input ->
        partial.outputStream().use { output -> input.copyTo(output) }
      }
      if (!partial.renameTo(dest)) throw java.io.IOException("Could not move download into the cache")
    } finally {
      partial.delete()
    }
  }
}
