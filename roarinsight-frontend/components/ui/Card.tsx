type CardProps = {
  children: React.ReactNode;
  className?: string;
};

export function Card({ children, className = "" }: CardProps) {
  return <article className={`surface rounded-lg p-6 ${className}`}>{children}</article>;
}
