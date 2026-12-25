import { NativeModule, registerWebModule } from "expo";

import type { ThumbnailParams } from "./ExpoPdf.types";

class ExpoPdfModule extends NativeModule {
	async shareAsync(_source: string): Promise<void> {}
	async getPageThumbnailAsync(_params: ThumbnailParams): Promise<string> {
		throw new Error("getPageThumbnailAsync is not available on web");
	}
	async clearCacheAsync(): Promise<void> {}
}

export default registerWebModule(ExpoPdfModule, "ExpoPdfModule");
