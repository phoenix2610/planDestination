import { Share2 } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';

export default function ShareButton({ title, text }) {
  const toast = useToast();
  const share = async (e) => {
    e.preventDefault();
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title, text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success('Link copied to clipboard');
      }
    } catch {}
  };
  return <button className="fav-btn" onClick={share} aria-label="Share"><Share2 size={16} /></button>;
}
