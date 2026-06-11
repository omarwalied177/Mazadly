const KEY = 'mazadly_bidder_id';

export function getBidderName(): string {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = 'User_' + Math.random().toString(36).slice(2, 8).toUpperCase();
    localStorage.setItem(KEY, id);
  }
  return id;
}
