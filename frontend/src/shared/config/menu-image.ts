const venuePhotoOrigin = "https://kababvenous1.menusaz.com";
const venuePhotoPath = "/Media_folder/1487/";

export const menuImagePattern = new URL(
  `${venuePhotoPath}**`,
  venuePhotoOrigin,
);
export function getMenuImage(imageUrl: string | null) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith("/") && !imageUrl.startsWith("//")) {
    return { src: imageUrl, unoptimized: false };
  }
  const url = URL.parse(imageUrl);
  if (url?.protocol !== "https:" || url.username || url.password) return null;
  const optimize =
    url.origin === venuePhotoOrigin &&
    url.pathname.startsWith(venuePhotoPath) &&
    !url.search;

  return { src: url.href, unoptimized: !optimize };
}
