type Props = {
  index?: string;
  title: string;
  desc: string;
  status?: string;
  onClick: () => void;
};

export default function MenuCard({
  index = "01",
  title,
  desc,
  status = "OPEN",
  onClick,
}: Props) {
  return (
    <button className="er-menu-card" data-index={index} onClick={onClick}>
      <h3 className="er-menu-card-title">{title}</h3>
      <p className="er-menu-card-desc">{desc}</p>
      <div className="er-menu-card-foot">
        <span>{status}</span>
        <span aria-hidden="true">→</span>
      </div>
    </button>
  );
}
