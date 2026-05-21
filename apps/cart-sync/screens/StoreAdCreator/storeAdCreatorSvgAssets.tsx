import IconAi from "../../assets/images/special-deals/icon-ai.svg";
import IconAiActive from "../../assets/images/special-deals/icon-ai-active.svg";
import IconChoosePhoto from "../../assets/images/special-deals/icon-choose-photo.svg";
import IconPhoto from "../../assets/images/special-deals/icon-photo.svg";
import IconPhotoActive from "../../assets/images/special-deals/icon-photo-active.svg";

export const FIGMA_DEALS_PHOTO_ICON_PT = 19.142;
export const FIGMA_DEALS_AI_ICON_W_PT = 16;
export const FIGMA_DEALS_AI_ICON_H_PT = 19;
export const FIGMA_DEALS_CHOOSE_PHOTO_ICON_PT = 41;

export function DealsPhotoTabIcon({ size, active }: { size: number; active: boolean }) {
  const Icon = active ? IconPhotoActive : IconPhoto;
  return <Icon width={size} height={size} />;
}

export function DealsAiTabIcon({
  width,
  height,
  active,
}: {
  width: number;
  height: number;
  active: boolean;
}) {
  const Icon = active ? IconAiActive : IconAi;
  return <Icon width={width} height={height} />;
}

export function DealsChoosePhotoIcon({ size }: { size: number }) {
  return <IconChoosePhoto width={size} height={size} />;
}
