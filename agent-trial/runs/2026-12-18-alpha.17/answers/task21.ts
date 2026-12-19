import { ai } from '@proveanything/smartlinks'

export async function askAssistant(collectionId: string, question: string): Promise<string> {
  const result = await ai.chat.responses.admin.create({ collectionId, input: question, stream: false })
  // The return type is `ResponsesResult | AsyncIterable<ResponsesStreamEvent>`; only the first has `output_text`.
  if ('output_text' in result) {
    return result.output_text
  }
  throw new Error('Expected a complete response, but the SDK returned a stream.')
}
