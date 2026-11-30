import { AdminOrder, CustomerRecord, OrderStatus } from '../data/catalog';
import {
  readCustomersStorage,
  readOrdersStorage,
  writeCustomersStorage,
  writeOrdersStorage,
} from './storage';

export function getAllOrders(): AdminOrder[] {
  return readOrdersStorage();
}

export function recordOrderInStorage(order: AdminOrder): {
  orders: AdminOrder[];
  customers: CustomerRecord[];
} {
  const currentOrders = readOrdersStorage();
  const nextOrders = [order, ...currentOrders];
  writeOrdersStorage(nextOrders);

  const currentCustomers = readCustomersStorage();
  const phoneKey = order.customer.phone.replace(/\s+/g, '').toLowerCase();
  const existingIdx = currentCustomers.findIndex(
    (c) => c.phone.replace(/\s+/g, '').toLowerCase() === phoneKey,
  );

  let nextCustomers: CustomerRecord[];
  if (existingIdx >= 0) {
    nextCustomers = currentCustomers.map((c, idx) =>
      idx === existingIdx
        ? {
            ...c,
            name: order.customer.name,
            city: order.customer.city,
            address: order.customer.address,
            email: order.customer.email || c.email,
            orderCount: c.orderCount + 1,
            totalSpent: c.totalSpent + (order.status === 'Cancelled' ? 0 : order.total),
            lastOrderDate: order.createdAt,
          }
        : c,
    );
  } else {
    nextCustomers = [
      {
        id: 'cust_' + (phoneKey.replace(/[^a-z0-9]/g, '') || Date.now()),
        name: order.customer.name,
        phone: order.customer.phone,
        email: order.customer.email || '',
        city: order.customer.city,
        address: order.customer.address,
        orderCount: 1,
        totalSpent: order.status === 'Cancelled' ? 0 : order.total,
        lastOrderDate: order.createdAt,
      },
      ...currentCustomers,
    ];
  }

  writeCustomersStorage(nextCustomers);
  return { orders: nextOrders, customers: nextCustomers };
}

export function updateOrderStatusInStorage(
  orderNumber: string,
  status: OrderStatus,
): AdminOrder[] {
  const next = readOrdersStorage().map((order) =>
    order.orderNumber === orderNumber
      ? { ...order, status, updatedAt: new Date().toISOString() }
      : order,
  );
  writeOrdersStorage(next);
  return next;
}

export function deleteCustomerInStorage(customerId: string): CustomerRecord[] {
  const next = readCustomersStorage().filter((c) => c.id !== customerId);
  writeCustomersStorage(next);
  return next;
}

export function updateCustomerInStorage(
  customerId: string,
  updates: Partial<CustomerRecord>,
): CustomerRecord[] {
  const next = readCustomersStorage().map((c) =>
    c.id === customerId ? { ...c, ...updates, id: c.id } : c,
  );
  writeCustomersStorage(next);
  return next;
}
