import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const AppShell = ({ role, children }) => (
  <div className="app-shell min-h-screen lg:flex">
    <Sidebar role={role} />
    <main className="app-canvas flex-1">
      <Topbar />
      <div className="p-3 md:p-5">{children}</div>
    </main>
  </div>
);

export default AppShell;
