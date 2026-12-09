import type { Color } from "@/types";

/** Справочник цветов. hex подобран под типичный оттенок ткани; рядом со свотчем всегда есть название. */
export const colors: Color[] = [
  { slug: "white", title: "белый", hex: "#f8f7f3" },
  { slug: "milk", title: "молочный", hex: "#efe6d5" },
  { slug: "beige", title: "бежевый", hex: "#d9c4a5" },
  { slug: "grey", title: "серый", hex: "#a3a19c" },
  { slug: "dark-grey", title: "тёмно-серый", hex: "#56575a" },
  { slug: "graphite", title: "графит", hex: "#3d3f42" },
  { slug: "black", title: "чёрный", hex: "#1c1b1a" },
  { slug: "chocolate", title: "шоколадный", hex: "#5a3b2b" },
  { slug: "brown", title: "коричневый", hex: "#7a5236" },
  { slug: "khaki", title: "хаки", hex: "#7c7653" },
  { slug: "olive", title: "оливковый", hex: "#6b6b3a" },
  { slug: "green", title: "зелёный", hex: "#2f6b45" },
  { slug: "blue", title: "синий", hex: "#2c4a8a" },
  { slug: "navy", title: "тёмно-синий", hex: "#1f2a44" },
  { slug: "indigo", title: "индиго", hex: "#2f3a66" },
  { slug: "light-blue", title: "голубой", hex: "#8fb4d9" },
  { slug: "red", title: "красный", hex: "#b3322b" },
];
