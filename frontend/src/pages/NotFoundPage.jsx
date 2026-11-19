import { Ghost } from 'lucide-react';
import { EmptyState } from '../components/StatusStates';

export default function NotFoundPage() {
  return (
    <div className="container-page py-16">
      <EmptyState icon={Ghost} title="404 – Page not found" message="The page you are looking for has vanished into the void." action="Back to the store" actionTo="/" />
    </div>
  );
}
