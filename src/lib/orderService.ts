import { AdminOrder, CustomerRecord, OrderStatus } from '../data/catalog';
import {
  readCustomersStorage,
  readOrdersStorage,
  writeCustomersStorage,
  writeOrdersStorage,
} from './storage';

function normalizePhoneKey(phone: string): string {
  return phone.replace(/\s+/g, '').toLowerCase();
}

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
  const phoneKey = normalizePhoneKey(order.customer.phone);
  const existingIdx = currentCustomers.findIndex(
    (c) => normalizePhoneKey(c.phone) === phoneKey,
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
): { orders: AdminOrder[]; customers: CustomerRecord[] } {
  const currentOrders = readOrdersStorage();
  const target = currentOrders.find((o) => o.orderNumber === orderNumber);
  if (!target) {
    throw new Error(`Order #${orderNumber} could not be found.`);
  }

  const nextOrders = currentOrders.map((order) =>
    order.orderNumber === orderNumber
      ? { ...order, status, updatedAt: new Date().toISOString() }
      : order,
  );
  writeOrdersStorage(nextOrders);

  const currentCustomers = readCustomersStorage();
  const wasCancelled = target.status === 'Cancelled';
  const isCancelled = status === 'Cancelled';

  if (wasCancelled === isCancelled) {
    return { orders: nextOrders, customers: currentCustomers };
  }

  const delta = isCancelled ? -target.total : target.total;
  const phoneKey = normalizePhoneKey(target.customer.phone);
  const nameKey = target.customer.name.trim().toLowerCase();

  let customerChanged = false;
  const nextCustomers = currentCustomers.map((c) => {
    const matches =
      (phoneKey && normalizePhoneKey(c.phone) === phoneKey) ||
      (!phoneKey && c.name.trim().toLowerCase() === nameKey);
    if (!matches) return c;
    customerChanged = true;
    return {
      ...c,
      totalSpent: Math.max(0, c.totalSpent + delta),
    };
  });

  if (customerChanged) {
    writeCustomersStorage(nextCustomers);
  }

  return { orders: nextOrders, customers: nextCustomers };
}

export function updateOrderDetailsInStorage(
  orderNumber: string,
  customerUpdates: AdminOrder['customer'],
): AdminOrder[] {
  const name = customerUpdates.name.trim();
  const phone = customerUpdates.phone.trim();
  const city = customerUpdates.city.trim();
  const address = customerUpdates.address.trim();
  const email = customerUpdates.email?.trim() || '';

  if (!name || !phone || !city || !address) {
    throw new Error('Customer name, phone, city, and delivery address are required.');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid customer email address.');
  }

  const currentOrders = readOrdersStorage();
  const target = currentOrders.find((o) => o.orderNumber === orderNumber);
  if (!target) {
    throw new Error(`Order #${orderNumber} could not be found.`);
  }

  const nextOrders = currentOrders.map((order) =>
    order.orderNumber === orderNumber
      ? {
          ...order,
          customer: {
            name,
            phone,
            city,
            address,
            ...(email ? { email } : {}),
          },
          updatedAt: new Date().toISOString(),
        }
      : order,
  );
  writeOrdersStorage(nextOrders);
  return nextOrders;
}

export function deleteCustomerInStorage(customerId: string): CustomerRecord[] {
  const current = readCustomersStorage();
  if (!current.some((c) => c.id === customerId)) {
    throw new Error('Customer record could not be found.');
  }
  const next = current.filter((c) => c.id !== customerId);
  writeCustomersStorage(next);
  return next;
}

export function updateCustomerInStorage(
  customerId: string,
  updates: Partial<CustomerRecord>,
): CustomerRecord[] {
  const current = readCustomersStorage();
  const existing = current.find((c) => c.id === customerId);
  if (!existing) {
    throw new Error('Customer record could not be found.');
  }

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.name;
  const nextPhone = updates.phone !== undefined ? updates.phone.trim() : existing.phone;
  const nextEmail = updates.email !== undefined ? updates.email.trim() : existing.email;
  const nextCity = updates.city !== undefined ? updates.city.trim() : existing.city;
  const nextAddress = updates.address !== undefined ? updates.address.trim() : existing.address;

  if (!nextName) {
    throw new Error('Customer name is required.');
  }
  if (!nextPhone || nextPhone.replace(/\D/g, '').length < 7) {
    throw new Error('Enter a valid contact phone number.');
  }
  if (nextEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
    throw new Error('Enter a valid email address or leave email blank.');
  }
  if (!nextCity) {
    throw new Error('Customer city is required.');
  }

  const next = current.map((c) =>
    c.id === customerId
      ? {
          ...c,
          ...updates,
          id: c.id,
          name: nextName,
          phone: nextPhone,
          email: nextEmail,
          city: nextCity,
          address: nextAddress,
        }
      : c,
  );
  writeCustomersStorage(next);
  return next;
}
