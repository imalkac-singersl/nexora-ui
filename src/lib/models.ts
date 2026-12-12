export interface ModelOption {
  /** Sent to the harness as `model_id` and passed through to Bedrock's Converse API. */
  id: string;
  /** Short name shown in the selector. */
  label: string;
  /** One-line hint shown under the label in the dropdown. */
  description?: string;
}

/**
 * Models offered in the selector. The first entry is the default.
 * Each `id` must be enabled in Bedrock (Model access) for the harness's AWS account/region.
 */
export const MODELS: readonly ModelOption[] = [
  {
    id: "global.amazon.nova-2-lite-v1:0",
    label: "Amazon Nova 2 Lite",
    description: "Fast and lightweight",
  },
  {
    id: "global.anthropic.claude-haiku-4-5-20251001-v1:0",
    label: "Claude Haiku 4.5",
    description: "Fast Anthropic model",
  },
  {
    id: "global.openai.gpt-5.6-luna",
    label: "OpenAI GPT-5.6 Luna",
    description: "OpenAI Lightweiget model",
  },
];

export const DEFAULT_MODEL_ID = MODELS[0].id;
