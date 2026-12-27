/** A photo from the phone as a profile's picture. It is kept with the profile on this TV and never sent anywhere. */
import { I18n } from "../../i18n/index.js";
import { openPhoneDialog } from "../../ui/components/phoneDialog.js";
import { buildPhotoPage } from "../../ui/screens/setup/phonePhotoPage.js";

const LONGEST = Math.ceil((400 * 1024 * 4) / 3) + 40;
const PICTURE = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;
const t = (key) => I18n.t(key);

/** Whether [value] has the shape of the picture the phone page makes. */
export const isProfilePhoto = (value) => typeof value === "string" && value.length <= LONGEST && PICTURE.test(value);

const opens = (address) =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 0 && image.naturalWidth <= 1024 && image.naturalHeight <= 1024);
    image.onerror = () => resolve(false);
    image.src = address;
  });

export function askProfilePhoto({ onPhoto, onClose }) {
  const close = openPhoneDialog({
    title: t("profile_photo_phone"),
    step: t("profile_photo_step"),
    html: buildPhotoPage({ t, locale: I18n.getLocale?.() }),
    onClose,
    async handle({ method, path, body }) {
      if (method !== "POST" || path !== "/api/photo") return { status: 404, json: {} };
      const photo = body?.photo;
      if (!isProfilePhoto(photo) || !(await opens(photo))) return { json: { done: false } };
      onPhoto(photo);
      // The phone gets its answer before the page behind it goes away.
      setTimeout(close, 1200);
      return { json: { done: true } };
    }
  });
}
