import type { ComponentProps } from "react";

/**
 * 別タブで開く外部リンク。
 *
 * `target` と `rel` を毎回手で書くと揃わなくなる(`noreferrer` だけの箇所と
 * `noopener noreferrer` の箇所が混ざっていた。#380)。開き方はここで固定し、
 * 呼び出し側からは変えられないようにしている。
 */
export default function ExternalLink(
  props: Omit<ComponentProps<"a">, "target" | "rel">,
) {
  return <a {...props} target="_blank" rel="noopener noreferrer" />;
}
