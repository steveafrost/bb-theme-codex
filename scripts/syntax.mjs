// Codex Desktop 26.1212.42035 editor colors, mapped to common TextMate
// scopes. BB uses Shiki, not Desktop's language-specific overrides.
const scopes = [
  ["#666666", "#999999", "comment punctuation variable.parameter keyword.operator meta.brace meta.tag"],
  ["#008809", "#85df7b", "string constant.other.symbol punctuation.definition.string markup.inserted"],
  ["#bd5800", "#fa994c", "variable identifier constant support.variable support.constant meta.object-literal.key entity.name.namespace markup.changed"],
  ["#d53538", "#f67576", "keyword storage entity.name.tag meta.selector markup.heading markup.deleted keyword.operator.new keyword.operator.delete"],
  ["#751ed9", "#b06dff", "entity.name.function entity.name.type entity.name.class support.function support.type support.class storage.type variable.function meta.function-call"],
  ["#0071ea", "#6dcbf4", "constant.language constant.numeric constant.character.escape entity.other.attribute-name keyword.operator.arithmetic keyword.operator.assignment keyword.operator.comparison keyword.operator.logical"],
  ["#001bcb", "#3d8dff", "string.regexp"],
];

export function syntaxTheme(type) {
  const dark = type === "dark";
  return JSON.stringify({
    name: dark ? "Codex Dark" : "Codex Light",
    type,
    colors: {
      "editor.background": dark ? "#111111" : "#ffffff",
      "editor.foreground": dark ? "#fcfcfc" : "#0d0d0d",
    },
    tokenColors: scopes.map(([lightColor, darkColor, names]) => ({
      scope: names.split(" "),
      settings: { foreground: dark ? darkColor : lightColor },
    })),
  }, null, 2) + "\n";
}
