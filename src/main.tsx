import { useEffect } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App';
import './index.css';

function Site() {
  useEffect(() => {
    import('./stage').catch(console.error); // without it the page stays in its static form
  }, []);
  return <App />;
}

const root = document.getElementById('root')!;
if (root.firstElementChild) hydrateRoot(root, <Site />); // built page: App is already in the HTML
else createRoot(root).render(<Site />);
