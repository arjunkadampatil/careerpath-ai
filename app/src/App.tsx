import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import Layout from './components/Layout';
import About from './pages/About';
import Analyze from './pages/Analyze';
import Bullets from './pages/Bullets';
import Roles from './pages/Roles';
import Trends from './pages/Trends';

const TITLES: Record<string, string> = { '/': 'Analyze', '/roles': 'Roles', '/bullets': 'Bullet improver', '/trends': 'Trending skills', '/about': 'About' };

function NotFound() {
  return (
    <div className="card text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <Link to="/" className="btn btn-primary mt-4">
        Back to Analyze
      </Link>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = `${TITLES[pathname] ?? 'Not found'} · CareerPath AI`;
  }, [pathname]);
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Analyze />} />
        <Route path="/roles" element={<Roles />} />
        <Route path="/bullets" element={<Bullets />} />
        <Route path="/trends" element={<Trends />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
