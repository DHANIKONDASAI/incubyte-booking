interface Props {
  title: string;
  subtitle?: string;
  bandColor?: string;
}

export default function PageHeader({ title, subtitle, bandColor }: Props) {
  return (
    <div className="page-header-band" style={{ backgroundColor: bandColor || undefined }}>
      <div className="page-header-band-inner">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
}
