import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getClientIp, rateLimit, rateLimitResponse } from '@/lib/rate-limit';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ protocol: string }> }
) {
  try {
    const limit = rateLimit(`lookup:${getClientIp(request)}`, 30, 60_000);
    if (!limit.ok) {
      return rateLimitResponse(
        limit,
        'Muitas consultas em pouco tempo. Aguarde um minuto e tente novamente.'
      );
    }

    const { protocol } = await params;
    const protocolUpper = protocol.toUpperCase().trim();

    const manifestation = await prisma.manifestation.findUnique({
      where: { protocol: protocolUpper },
      // Rota pública: nunca incluir authorName/authorEmail.
      select: {
        protocol: true,
        type: true,
        tema: true,
        title: true,
        content: true,
        status: true,
        responseText: true,
        createdAt: true,
      },
    });

    if (!manifestation) {
      return NextResponse.json(
        { error: 'Protocolo não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json(manifestation);
  } catch (error) {
    console.error('Erro ao buscar manifestação:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}