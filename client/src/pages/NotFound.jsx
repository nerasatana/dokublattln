import { useLocation } from 'react-router-dom';
import { usePageTitle } from '../helpers.js';
import LostCard, { Code, SwayingLeaf } from '../components/LostCard.jsx';

// Unknown address: a big "404" whose 0 is the swaying logo leaf
export default function NotFound() {
  usePageTitle('Seite nicht gefunden');
  const location = useLocation();

  return (
    <LostCard
      illustration={
        <>
          4<SwayingLeaf />4
        </>
      }
      title="Dieses Blattl gibt es nicht"
    >
      Die Seite <Code>{location.pathname}</Code> wurde nicht gefunden. Vielleicht ist der Link veraltet oder die Adresse
      hat einen Tippfehler.
    </LostCard>
  );
}
