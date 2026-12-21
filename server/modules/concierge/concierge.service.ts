import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import type { ConciergeChatResponse } from '@shared/api.interface';
import type { ConciergeChatDto } from './concierge.dto';

interface KnowledgeAnswer {
  reply: string;
  suggestions: string[];
}

const DEFAULT_SUGGESTIONS = [
  'How is wheat-straw art made?',
  'Do you ship worldwide?',
  'How do I care for my piece?',
];

function matchAnswer(message: string): KnowledgeAnswer {
  const text = message.toLowerCase();

  if (/(ship|deliver|arrive|international|abroad|track|country|countries|days)/.test(text)) {
    return {
      reply:
        'We ship worldwide from our atelier in Kaifeng, China. Orders over $500 travel with complimentary insured express shipping; smaller orders are a flat $28. Each work is framed, packed in a custom crate and dispatched within 5–10 business days after payment, with tracking sent by email. Delivery usually takes 5–9 business days depending on destination and customs.',
      suggestions: ['How long does a commission take?', 'How do I track my order?', 'What is your return policy?'],
    };
  }

  if (/(pay|payment|card|secure|checkout|currency|usd)/.test(text)) {
    return {
      reply:
        'Checkout is in US dollars and accepts major cards. Every order is confirmed by email as soon as payment is approved, and your work is reserved for 48 hours while you complete checkout. This storefront is currently running in test payment mode, so no real charge is made; a valid test card such as 4242 4242 4242 4242 will complete the flow.',
      suggestions: ['Is shipping insured?', 'Can I change my shipping address?', 'How do I care for my piece?'],
    };
  }

  if (/(track|order status|my order|where is my|look up|lookup)/.test(text)) {
    return {
      reply:
        'You can follow every step on your order page: order placed, payment confirmed, atelier preparation, courier hand-off and delivery. Open the confirmation link from your email, or visit the order page with your order number and the email used at checkout. Once your parcel is handed to DHL, FedEx, UPS or EMS, the tracking number appears there too.',
      suggestions: ['When will my order ship?', 'How do I care for my piece?', 'Do you ship worldwide?'],
    };
  }

  if (/(care|clean|hang|hang|mount|frame|sun|light|dust|maintain)/.test(text)) {
    return {
      reply:
        'Keep your straw painting out of direct sunlight and away from damp walls. Dust gently with a dry, soft brush or microfibre cloth; never use water or cleaning sprays on the straw. Each piece arrives framed with museum glass and a hanging template. For the first week, let the frame settle at room temperature before hanging it.',
      suggestions: ['What materials are used?', 'Is the artwork fragile?', 'Do you ship worldwide?'],
    };
  }

  if (/(made|make|craft|how.*(made|work)|process|technique|steps|months|weeks)/.test(text)) {
    return {
      reply:
        'Mai Gan Hua is an intangible cultural heritage craft from Kaifeng. Wheat straw is harvested, cleaned, steamed and split by hand, then naturally dyed, flattened with a blade and burnished until it gleams like silk. The artisan sketches the composition, cuts thousands of tiny strips and inlays them one by one onto an archival panel using tweezers. After pressing and sealing, the work is framed with museum glass. A piece typically takes 3–10 weeks depending on complexity.',
      suggestions: ['What is the history of this craft?', 'How long does a commission take?', 'Are the works signed?'],
    };
  }

  if (/(material|real|natural|straw|wheat|dye|fragile|last|archive|archival)/.test(text)) {
    return {
      reply:
        'Every work is made from natural wheat straw, dyed with plant and mineral pigments, then fixed on an archival board and sealed with a UV-protective natural finish. The shimmer you see comes from the straw itself, not paint or foil. With normal indoor care away from strong sunlight, a properly framed piece can be enjoyed for generations. Because each stalk is natural, slight variations in tone are part of the character of the edition.',
      suggestions: ['How do I care for my piece?', 'How is wheat-straw art made?', 'Are the works signed?'],
    };
  }

  if (/(price|cost|how much|budget|\$|usd|expensive|afford)/.test(text)) {
    return {
      reply:
        'Original works in the collection range from $390 to $1,480, with most pieces between $480 and $760. Each is hand-made in a limited edition, signed and sealed, and arrives framed with a certificate of authenticity. Shipping is complimentary on orders over $500; otherwise a flat $28.',
      suggestions: ['Show me works under $600', 'Do you offer commissions?', 'Explain the editions'],
    };
  }

  if (/(commission|custom|bespoke|size|personal|request|own picture|photo)/.test(text)) {
    return {
      reply:
        'Yes — our atelier accepts a small number of private commissions each season. Share the motif, preferred dimensions and the wall it is intended for, and we will reply within two business days with a sketch direction, a firm quote and a making schedule. Commission lead times are usually 6–12 weeks.',
      suggestions: ['How long does a commission take?', 'What is the price range?', 'How do I care for my piece?'],
    };
  }

  if (/(return|refund|exchange|damage|broken|warranty)/.test(text)) {
    return {
      reply:
        'Each work is inspected and photographed before dispatch. If a piece arrives damaged, send photos of the parcel and frame within 48 hours of delivery and we will arrange a repair or replacement. Unopened, undamaged works may be returned within 14 days of delivery for a refund of the artwork price; return shipping and any duties are the buyer’s responsibility.',
      suggestions: ['How do I track my order?', 'Do you ship worldwide?', 'How do I care for my piece?'],
    };
  }

  if (/(signed|certificate|edition|authentic|limited|value|heritage|history|intangible|what is|what's)/.test(text)) {
    return {
      reply:
        'Mai Gan Hua — literally “wheat straw painting” — began in China over two thousand years ago and was listed as a national intangible cultural heritage in 2008. Kaifeng in Henan remains its best-known home. Our works are signed by the artisan, numbered within a limited edition and sealed on the reverse; each comes with a numbered certificate describing the motif and fibres used.',
      suggestions: ['How is wheat-straw art made?', 'Are the works signed?', 'How do I care for my piece?'],
    };
  }

  return {
    reply:
      'I’m the Golden Stalk atelier concierge. I can help you choose a work for your space, explain how Mai Gan Hua is made, estimate delivery, or walk through a commission. What would you like to know?',
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

@Injectable()
export class ConciergeService {
  private readonly logger = new Logger(ConciergeService.name);

  constructor(private readonly httpService: HttpService) {}

  async chat(dto: ConciergeChatDto): Promise<ConciergeChatResponse> {
    // External API/SDK integration point: set CONCIERGE_API_URL and CONCIERGE_API_KEY.
    const externalUrl = process.env.CONCIERGE_API_URL?.trim();
    if (externalUrl) {
      const response = await this.callExternal(externalUrl, dto);
      if (response) return response;
    }
    const answer = matchAnswer(dto.message);
    return { reply: answer.reply, source: 'knowledge', suggestions: answer.suggestions };
  }

  private async callExternal(
    url: string,
    dto: ConciergeChatDto,
  ): Promise<ConciergeChatResponse | null> {
    const apiKey = process.env.CONCIERGE_API_KEY?.trim();
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          url,
          {
            message: dto.message,
            history: dto.history ?? [],
            model: process.env.CONCIERGE_MODEL ?? undefined,
          },
          {
            timeout: 12000,
            headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
          },
        ),
      );
      const data: unknown = response.data;
      const record =
        typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : null;
      const reply =
        record && typeof record.reply === 'string' ? record.reply.trim() : '';
      if (!reply) return null;
      const rawSuggestions = record && Array.isArray(record.suggestions) ? record.suggestions : [];
      const suggestions = rawSuggestions
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, 4);
      return {
        reply,
        source: 'external',
        suggestions: suggestions.length > 0 ? suggestions : DEFAULT_SUGGESTIONS,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown error';
      this.logger.warn(`External concierge request failed, using local knowledge: ${message}`);
      return null;
    }
  }
}
