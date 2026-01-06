import pytest
from reconciliation import calculate_score, generate_explanation, InvoiceInput, TransactionInput


def test_exact_amount_match():
    invoice = InvoiceInput(
        id="inv1",
        amount=100.0,
        currency="USD",
        invoice_date="2024-01-15T00:00:00Z",
        description="Test invoice",
    )
    transaction = TransactionInput(
        id="tx1",
        amount=100.0,
        currency="USD",
        posted_at="2024-01-15T00:00:00Z",
        description="Test transaction",
    )
    score = calculate_score(invoice, transaction)
    assert score >= 50.0  # Should have exact amount match


def test_date_proximity():
    invoice = InvoiceInput(
        id="inv1",
        amount=100.0,
        currency="USD",
        invoiceDate="2024-01-15T00:00:00Z",
        description="Test invoice",
    )
    transaction = TransactionInput(
        id="tx1",
        amount=100.0,
        currency="USD",
        postedAt="2024-01-16T00:00:00Z",  # 1 day later
        description="Test transaction",
    )
    score = calculate_score(invoice, transaction)
    assert score > 0


def test_explanation_content():
    invoice = InvoiceInput(
        id="inv1",
        amount=100.0,
        currency="USD",
        invoice_date="2024-01-15T00:00:00Z",
        description="Test invoice",
    )
    transaction = TransactionInput(
        id="tx1",
        amount=100.0,
        currency="USD",
        posted_at="2024-01-15T00:00:00Z",
        description="Test transaction",
    )
    explanation = generate_explanation(invoice, transaction, 70.0)
    assert explanation.summary
    assert len(explanation.factors) > 0


def test_scoring_order():
    from reconciliation import Query
    
    query = Query()
    invoices = [
        InvoiceInput(id="inv1", amount=100.0, currency="USD"),
        InvoiceInput(id="inv2", amount=200.0, currency="USD"),
    ]
    transactions = [
        TransactionInput(id="tx1", amount=100.0, currency="USD", postedAt="2024-01-15T00:00:00Z"),
        TransactionInput(id="tx2", amount=200.0, currency="USD", postedAt="2024-01-15T00:00:00Z"),
    ]
    
    candidates = query.scoreCandidates("tenant1", invoices, transactions, topN=10)
    
    # Should be sorted by score descending
    scores = [c.score for c in candidates]
    assert scores == sorted(scores, reverse=True)

