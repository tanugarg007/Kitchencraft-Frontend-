import { PHONE_NUMBER } from '../config/contact';

export default function CallFloat() {
  return (
    <a className="call-float" href={`tel:${PHONE_NUMBER}`} aria-label="Call now">
      Call
    </a>
  );
}