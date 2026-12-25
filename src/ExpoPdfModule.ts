import { NativeModule, requireNativeModule } from "expo";

import type { ThumbnailParams } from "./ExpoPdf.types";

declare class ExpoPdfModule extends NativeModule {
	shareAsync(source: string): Promise<void>;
	getPageThumbnailAsync(params: ThumbnailParams): Promise<string>;
	clearCacheAsync(): Promise<void>;
}

export default requireNativeModule<ExpoPdfModule>("ExpoPdf");
