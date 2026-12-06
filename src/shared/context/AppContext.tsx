import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import {
  fetchMyBids,
  fetchNotifications,
  saveNotification,
  markAllNotificationsRead,
} from "../api/dashboard";
import { fetchMyRequests, type ApiRequest } from "../api/requests";

export type ActiveBid = {
  id: string;
  adId: string;
  title: string;
  image: string;
  myBid: number;
  currentBid: number;
  isWinning: boolean;
  timeLeft: string;
  auctionEndDate?: string;
  status?: string;
};

export type AppNotification = {
  id: string;
  text: string;
  type: "warning" | "info" | "success";
  time: string;
  read: boolean;
};

type AppContextType = {
  activeBids: ActiveBid[];
  notifications: AppNotification[];
  myRequests: ApiRequest[];
  isLoadingDashboard: boolean;
  addOrUpdateBid: (bid: ActiveBid) => void;
  addNotification: (notif: { text: string; type: "warning" | "info" | "success"; adId?: string }) => void;
  markAllRead: () => void;
  refreshDashboard: () => Promise<void>;
  unreadCount: number;
};

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [activeBids, setActiveBids] = useState<ActiveBid[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [myRequests, setMyRequests] = useState<ApiRequest[]>([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);

  const refreshDashboard = useCallback(async () => {
    if (!user?.id || !user?.token) return;
    setIsLoadingDashboard(true);
    try {
      const [bids, notifs, requests] = await Promise.all([
        fetchMyBids(user.token),
        fetchNotifications(user.token),
        fetchMyRequests(user.token),
      ]);
      setActiveBids(bids);
      setNotifications(notifs);
      setMyRequests(requests);
    } catch (err) {
      console.error("Dashboard load failed:", err);
    } finally {
      setIsLoadingDashboard(false);
    }
  }, [user?.id, user?.token]);

useEffect(() => {
  if (isAuthenticated && user?.id) {
    refreshDashboard();

    // Poll every 15 seconds for near-real-time updates
    const interval = setInterval(refreshDashboard, 15_000);
    return () => clearInterval(interval);
  } else {
    setActiveBids([]);
    setNotifications([]);
    setMyRequests([]);
  }
}, [isAuthenticated, user?.id, refreshDashboard]);

  const addOrUpdateBid = useCallback((newBid: ActiveBid) => {
    setActiveBids((prev) => {
      const exists = prev.find((b) => b.adId === newBid.adId);
      if (exists) {
        return prev.map((b) => (b.adId === newBid.adId ? { ...newBid, isWinning: true } : b));
      }
      return [newBid, ...prev];
    });
  }, []);

  const addNotification = useCallback(
    (notif: { text: string; type: "warning" | "info" | "success"; adId?: string }) => {
      if (!user?.id || !user?.token) return;
      const optimistic: AppNotification = {
        id: Math.random().toString(36).slice(2),
        text: notif.text,
        type: notif.type,
        time: "Just now",
        read: false,
      };
      setNotifications((prev) => [optimistic, ...prev.slice(0, 19)]);
      saveNotification(user.token, notif).catch(console.error);
    },
    [user?.id, user?.token]
  );

  const markAllRead = useCallback(() => {
    if (!user?.id || !user?.token) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markAllNotificationsRead(user.token).catch(console.error);
  }, [user?.id, user?.token]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        activeBids,
        notifications,
        myRequests,
        isLoadingDashboard,
        addOrUpdateBid,
        addNotification,
        markAllRead,
        refreshDashboard,
        unreadCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
}

