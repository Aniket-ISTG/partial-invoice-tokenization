export default function Card({
  children,
  className = "",
  as: As = "div",
  ...props
}) {
  return (
    <As className={`glass rounded-2xl ${className}`} {...props}>
      {children}
    </As>
  );
}

