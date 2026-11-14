/**
 * Copie un texte dans le presse-papiers.
 * navigator.clipboard n'existe qu'en contexte sécurisé (https, localhost) : ailleurs, par exemple
 * http://<machine>.local en dev, repli sur execCommand("copy"), qui doit rester dans le clic de l'utilisateur.
 * container : élément où poser le champ temporaire. Dans un dialog, le piège à focus empêche de
 * sélectionner un champ placé en dehors.
 */
export async function copyText(text: string, container: HTMLElement = document.body): Promise<void> {
  if (window.isSecureContext && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.readOnly = true;
  Object.assign(textarea.style, { position: "fixed", top: "0", left: "0", opacity: "0", pointerEvents: "none" });
  container.appendChild(textarea);
  textarea.select();
  try {
    if (!document.execCommand("copy")) throw new Error("Copie refusée par le navigateur");
  } finally {
    textarea.remove();
  }
}
