import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Empty } from '../components/UI.jsx';
import { useTitle } from '../lib/hooks.js';

export default function NotFound() {
  useTitle('Page not found');
  return <div className="container section"><Empty icon={Compass} title="Looks like you’ve wandered off the map" text="The page you’re looking for doesn’t exist or has moved." action={<Link to="/" className="btn btn-primary">Back to home</Link>} /></div>;
}
