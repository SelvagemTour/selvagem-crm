import type { Customer, Purchase, Tour } from "./types";

export interface ReservationSales {
  customer_id: string;
  purchases: Purchase[];
  total_sales: number;
  reservation_count: number;
}

/** Replaces the snapshot on each read, so refreshes and cancellations cannot double-count sales. */
export function withReservationSales(customer: Customer, sales?: ReservationSales): Customer {
  return { ...customer, purchases: sales?.purchases ?? [], totalSales: sales?.total_sales ?? 0, reservationCount: sales?.reservation_count ?? 0 };
}

export function customerTotalSales(customer: Customer): number {
  return customer.totalSales ?? customer.purchases.filter((p) => p.status !== "pendente").reduce((sum, p) => sum + p.value, 0);
}

export function customerReservationCount(customer: Customer): number {
  return customer.reservationCount ?? customer.purchases.filter((p) => p.status !== "pendente").length;
}

export function interestTour(customer: Customer, tours: Tour[]): Tour | undefined {
  return tours.find((tour) => tour.id === customer.interestTourId) ?? tours.find((tour) =>
    customer.tags.some((tag) => tag.toLocaleLowerCase("pt-BR") === `interesse:${tour.name}`.toLocaleLowerCase("pt-BR")));
}