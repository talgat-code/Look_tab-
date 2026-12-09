import type { SVGProps } from "react";

/** Вешалка из логотипа в стиле lucide (24×24, stroke). В наборе lucide такой иконки нет. */
export function HangerIcon({ strokeWidth = 1.5, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M9.5 6.5a2.5 2.5 0 1 1 3.6 2.24c-.7.34-1.1.86-1.1 1.56v.2" />
      <path d="M12 10.5 3.6 15.4A1.2 1.2 0 0 0 4.2 17.6h15.6a1.2 1.2 0 0 0 .6-2.2L12 10.5Z" />
    </svg>
  );
}
