export default function Marquee() {
  const text = "Induction • Glassware • Crockery • Wholesale • ";
  return (
    <div className="marquee">
      <div className="marquee-track">
        {text.repeat(8)}
      </div>
    </div>
  );
}
