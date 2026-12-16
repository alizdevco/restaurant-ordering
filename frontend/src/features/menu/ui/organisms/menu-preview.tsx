import { FloatingCart } from "@/features/cart/ui/floating-cart";
import type { MenuItem } from "../../schemas/menu.schema";
import { MenuCategoryNav } from "../molecules/menu-category-nav";
import { MenuDishCard } from "../molecules/menu-dish-card";
import { MenuHeader } from "../molecules/menu-header";
type MenuCategory = {
  id: string;
  name: string;
  items: readonly MenuItem[];
};
export function MenuPreview({
  categories,
}: {
  categories: readonly MenuCategory[];
}) {
  return (
    <section
      id="menu"
      aria-labelledby="menu-title"
      tabIndex={-1}
      className="border-0 border-y border-solid border-venous-line bg-venous-surface [--menu-category-bar-height:5.25rem] md:[--menu-category-bar-height:5.75rem]"
    >
      <MenuHeader />
      <MenuContent categories={categories} />
    </section>
  );
}
function MenuContent({ categories }: { categories: readonly MenuCategory[] }) {
  if (!categories.length) {
    return (
      <p className="mx-auto mt-0 mb-12 max-w-[90rem] px-venous-gutter text-venous-muted">
        هنوز غذایی در منو ثبت نشده است.
      </p>
    );
  }
  const groups = categories.map((category) => ({
    ...category,
    anchorId: `menu-category-${encodeURIComponent(category.id)}`,
  }));
  return (
    <>
      <MenuCategoryNav
        links={groups.map(({ id, anchorId, name }) => ({
          id: anchorId,
          categoryId: id,
          name,
        }))}
      />
      <div className="mx-auto box-border max-w-[90rem] px-venous-gutter pb-5">
        {groups.map(({ anchorId, items, name }) => (
          <section
            key={anchorId}
            id={anchorId}
            aria-labelledby={`${anchorId}-title`}
            tabIndex={-1}
            className="border-0 border-b border-solid border-venous-line py-7 last:border-b-0 md:py-10 [--venous-anchor-offset:calc(var(--venous-header-height)_+_var(--menu-category-bar-height)_+_1rem)]"
          >
            <h3
              id={`${anchorId}-title`}
              className="mt-0 mb-4 text-2xl font-extrabold md:mb-5 md:text-3xl"
            >
              {name}
            </h3>
            <ul
              className="m-0 grid list-none gap-5 p-0 lg:grid-cols-2 lg:gap-6"
              role="list"
            >
              {items.map((item) => (
                <MenuDishCard key={item.id} {...item} />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <FloatingCart />
    </>
  );
}
