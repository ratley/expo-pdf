package expo.modules.pdf

import java.io.File
import java.net.URL

/** Disk cache for remote PDFs, shared by the view and the thumbnail function. */
internal object PdfCache {
  private const val DIR_NAME = "ExpoPdfCache"

  fun dir(cacheRoot: File): File = File(cacheRoot, DIR_NAME)

  /**
   * Returns the cached copy of [url], downloading it first if needed. Downloads go to a
   * temporary file that is renamed into place only when complete, so an interrupted
   * download never leaves a truncated PDF that later loads would treat as cached.
   */
  fun fetch(cacheRoot: File, url: String): File {
    val dir = dir(cacheRoot)
    if (!dir.exists()) dir.mkdirs()
    val dest = File(dir, url.hashCode().toUInt().toString() + ".pdf")
    if (dest.exists() && dest.length() > 0) return dest

    val partial = File.createTempFile("download", ".part", dir)
    try {
      URL(url).openStream().use { input ->
        partial.outputStream().use { output -> input.copyTo(output) }
      }
      if (!partial.renameTo(dest)) {
        partial.copyTo(dest, overwrite = true)
      }
    } finally {
      partial.delete()
    }
    return dest
  }
}
