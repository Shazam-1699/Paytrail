import { Link } from 'react-router-dom';

import { Logo } from '../components/layout/Logo.jsx';
import { Button } from '../components/ui/Button.jsx';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-ink-50 px-6 text-center">
      <div>
        <div className="flex justify-center">
          <Logo />
        </div>
        <p className="mt-10 font-display text-6xl font-bold text-ink-200">404</p>
        <h1 className="mt-2 font-display text-xl font-bold text-ink-950">
          That page does not exist
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          The link may be out of date, or the page may have moved.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button as={Link} to="/" variant="outline">
            Home
          </Button>
          <Button as={Link} to="/app">
            Go to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
