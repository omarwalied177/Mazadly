import { RouterProvider } from "react-router";
import { router } from "./routes";
import { AppProvider } from "../shared/context/AppContext";
import { AuthProvider } from "../shared/context/AuthContext";

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>
    </AuthProvider>
  );
}
