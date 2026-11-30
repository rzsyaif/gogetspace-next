import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** separators are drawn, not typed: <Dot /> or dotted("a · b") from @gogetspace/baseplate (see packages/baseplate/src/ui/dot.tsx) */
const DOT = "Use <Dot /> or dotted() from @gogetspace/baseplate instead of a typed “·”, and start the bit after it with a capital.";
const dotRule = {
  rules: {
    "no-restricted-syntax": [
      "error",
      { selector: "JSXText[value=/·/]", message: DOT },
      { selector: "JSXAttribute[name.name!=/^(placeholder|title|aria-.*)$/] > Literal[value=/·/]", message: DOT },
      { selector: "JSXExpressionContainer > Literal[value=/·/]", message: DOT },
      { selector: "JSXExpressionContainer > TemplateLiteral > TemplateElement[value.raw=/·/]", message: DOT },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  dotRule,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Figma shader runtime and shader modules, copied verbatim from the design
    "src/lib/shader-runtime/**",
    "src/lib/custom-effects/**",
  ]),
]);

export default eslintConfig;
