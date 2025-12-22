import { Routes, Route, Outlet, Navigate } from "react-router-dom";

// Layout Components (Placeholders)
const Nav = () => <nav style={{ padding: '1rem', background: '#eee' }}>Sidebar & Header</nav>;
const Footer = () => <footer style={{ padding: '1rem', textAlign: 'center' }}>© 2025 Admin Panel</footer>;

// Dummy Pages
const Home = () => <div><h2>Dashboard Home</h2><p>Welcome to the admin panel.</p></div>;
const RestaurantList = () => <div><h2>Restaurants</h2><p>Table of restaurants goes here.</p></div>;
const Error404 = () => <h2>404 - Page Not Found</h2>;

const Markup = () => {
  const allRoutes = [
    { url: "", component: <Home /> },
    { url: "dashboard", component: <Home /> },
    { url: "restaurants-list", component: <RestaurantList /> },
  ];

  return (
    <Routes>
      <Route element={<MainLayout />}>
        {allRoutes.map((data, i) => (
          <Route key={i} path={data.url} element={data.component} />
        ))}
      </Route>
      <Route path="*" element={<Error404 />} />
    </Routes>
  );
};

function MainLayout() {
  return (
    <div id="main-wrapper" className="show">
      <Nav />
      <div className="content-body" style={{ minHeight: '80vh', padding: '2rem' }}>
        <div className="container-fluid">
          {/* Outlet renders the child routes defined in Markup */}
          <Outlet />
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default Markup;