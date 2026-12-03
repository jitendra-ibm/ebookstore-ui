import { http } from '@/api/httpClient';
import type { Address, Cart } from '@/api/types';

export const cartApi = {
  get: (signal?: AbortSignal) => http.get<Cart>('/cart', { signal }),
  addItem: (bookId: string, quantity = 1) => http.post<Cart>('/cart/items', { bookId, quantity }),
  setQuantity: (bookId: string, quantity: number) =>
    http.patch<Cart>(`/cart/items/${encodeURIComponent(bookId)}`, { quantity }),
  removeItem: (bookId: string) => http.delete<Cart>(`/cart/items/${encodeURIComponent(bookId)}`),
  applyCoupon: (code: string) => http.post<Cart>('/cart/coupon', { code }),
  removeCoupon: () => http.delete<Cart>('/cart/coupon'),
  giftPointsBalance: (signal?: AbortSignal) =>
    http.get<{ balance: number }>('/me/gift-points', { signal }),
  redeemGiftPoints: (points: number) => http.post<Cart>('/cart/gift-points', { points }),
};

export const addressApi = {
  list: (signal?: AbortSignal) => http.get<{ items: Address[] }>('/me/addresses', { signal }),
  create: (address: Address) => http.post<Address>('/me/addresses', address),
  update: (id: string, address: Address) =>
    http.put<Address>(`/me/addresses/${encodeURIComponent(id)}`, address),
  remove: (id: string) => http.delete<void>(`/me/addresses/${encodeURIComponent(id)}`),
};
