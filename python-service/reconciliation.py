from typing import List, Optional
from strawberry import type, field, input
from datetime import datetime


@input
class InvoiceInput:
    id: str
    amount: float
    currency: str
    invoiceDate: Optional[str] = None
    description: Optional[str] = None


@input
class TransactionInput:
    id: str
    amount: float
    currency: str
    postedAt: str
    description: Optional[str] = None


@type
class Explanation:
    summary: str
    factors: List[str]


@type
class MatchCandidate:
    invoiceId: str
    bankTransactionId: str
    score: float
    explanation: Explanation


@type
class Query:
    @field
    def health(self) -> str:
        return "ok"
    
    @field
    def scoreCandidates(
        self,
        tenantId: str,
        invoices: List[InvoiceInput],
        transactions: List[TransactionInput],
        topN: int = 10,
    ) -> List[MatchCandidate]:
        candidates = []
        
        for invoice in invoices:
            for transaction in transactions:
                score = calculate_score(invoice, transaction)
                if score > 0:
                    candidates.append(
                        MatchCandidate(
                            invoiceId=invoice.id,
                            bankTransactionId=transaction.id,
                            score=score,
                            explanation=generate_explanation(invoice, transaction, score),
                        )
                    )
        
        candidates.sort(key=lambda x: x.score, reverse=True)
        return candidates[:topN]


def calculate_score(invoice: InvoiceInput, transaction: TransactionInput) -> float:
    score = 0.0
    
    # Exact amount match (strong)
    if abs(invoice.amount - transaction.amount) < 0.01:
        score += 50.0
    
    # Date proximity within ±3 days
    if invoice.invoiceDate and transaction.postedAt:
        try:
            inv_date = datetime.fromisoformat(invoice.invoiceDate.replace('Z', '+00:00'))
            tx_date = datetime.fromisoformat(transaction.postedAt.replace('Z', '+00:00'))
            days_diff = abs((tx_date - inv_date).days)
            if days_diff <= 3:
                score += 30.0 - (days_diff * 10.0)
        except (ValueError, AttributeError):
            pass
    
    # Text similarity (simple contains check)
    if invoice.description and transaction.description:
        inv_desc = invoice.description.lower()
        tx_desc = transaction.description.lower()
        if inv_desc in tx_desc or tx_desc in inv_desc:
            score += 20.0
    
    return min(100.0, score)


def generate_explanation(
    invoice: InvoiceInput, transaction: TransactionInput, score: float
) -> Explanation:
    factors = []
    
    if abs(invoice.amount - transaction.amount) < 0.01:
        factors.append("exact amount match")
    
    if invoice.invoiceDate and transaction.postedAt:
        try:
            inv_date = datetime.fromisoformat(invoice.invoiceDate.replace('Z', '+00:00'))
            tx_date = datetime.fromisoformat(transaction.postedAt.replace('Z', '+00:00'))
            days_diff = abs((tx_date - inv_date).days)
            if days_diff <= 3:
                factors.append(f"date proximity: {days_diff} days")
        except (ValueError, AttributeError):
            pass
    
    if invoice.description and transaction.description:
        factors.append("description similarity")
    
    summary = f"Match score: {score:.1f}. {', '.join(factors) if factors else 'No strong matches'}."
    
    return Explanation(
        summary=summary,
        factors=factors if factors else ["No matching factors found"],
    )

