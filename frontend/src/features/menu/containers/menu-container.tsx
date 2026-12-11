import { getMenu } from "../services/menu.service";
import { MenuPreview } from "../ui/organisms/menu-preview";
export default async function MenuContainer() {
  const { categories } = await getMenu();
  return <MenuPreview categories={categories} />;
}
