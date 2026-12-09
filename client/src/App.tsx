import { Route, Routes } from 'react-router';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Search from './pages/Search';
import MyList from './pages/MyList';
import Login from './pages/Login';
import Register from './pages/Register';
import Title from './pages/Title';

/** The app shell: navigation, the page routes and the footer. */
export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/my-list" element={<MyList />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/title/:type/:id" element={<Title />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="gutter-x py-10 text-center text-xs text-ink-muted">
        Educational portfolio project. Not affiliated with or endorsed by Netflix.
      </footer>
    </>
  );
}
