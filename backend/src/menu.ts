import { Controller, Get, Header } from "@nestjs/common";
import { Database } from "./database";

const order = [{ position: "asc" }, { id: "asc" }] satisfies Array<
  { position: "asc" } | { id: "asc" }
>;

@Controller("menu")
export class MenuController {
  constructor(private readonly db: Database) {}
  @Get()
  @Header("Cache-Control", "no-store")
  async getPublicMenu() {
    const visible = { withdrawn: false, options: { some: {} } };
    const categories = await this.db.$transaction(
      (tx) =>
        tx.category.findMany({
          where: { items: { some: visible } },
          orderBy: order,
          select: {
            id: true,
            name: true,
            items: {
              where: visible,
              orderBy: order,
              select: {
                id: true,
                name: true,
                description: true,
                imageUrl: true,
                options: {
                  orderBy: order,
                  select: {
                    id: true,
                    sizeName: true,
                    priceToman: true,
                    isAvailable: true,
                  },
                },
              },
            },
          },
        }),
      { isolationLevel: "RepeatableRead" },
    );
    return { categories };
  }
}
