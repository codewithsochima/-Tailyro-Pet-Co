
import HomePage from './pages/HomePage';
import DepartmentPage from './pages/DepartmentPage';

function App() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();

  if (path === '/dog' || path === '/dogs') {
    return <DepartmentPage pet="dog" />;
  }

  if (path === '/cat' || path === '/cats') {
    return <DepartmentPage pet="cat" />;
  }

  return <HomePage />;
}

export default App;
