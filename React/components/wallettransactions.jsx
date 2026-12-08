function WalletTransactions(props) {
    // convert trans types into readable names
    function getTransactionName(type) {
        if (type === "initial_credit") {
            return "Initial demo credits";
        }

        if (type === "demo_top_up") {
            return "Demo credit top-up";
        }

        if (type === "bid_reserved") {
            return "Credits reserved for bid";
        }

        if (type === "bid_released") {
            return "Reserved credits released";
        }

        if (type === "auction_payment") {
            return "Auction payment";
        }

        if (type === "seller_payout") {
            return "Seller payout";
        }

        return "Wallet transaction";
    }

    // format the trans amount
    function formatAmount(amount) {
        const formattedAmount = new Intl.NumberFormat("en-US").format(
            Math.abs(amount),
        );

        if (amount > 0) {
            return `+${formattedAmount}`;
        }

        if (amount < 0) {
            return `-${formattedAmount}`;
        }

        return "0";
    }

    // format trans dates
    function formatDate(date) {
        return new Date(date).toLocaleString();
    }

    return (
        <div className="card wallet-section-card">
            <div className="card-body">
                <h2>Transaction history</h2>

                {props.transactions.length === 0 && <p>No transactions yet.</p>}

                {props.transactions.length > 0 && (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead>
                                <tr>
                                    <th>Transaction</th>
                                    <th>Date</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {props.transactions.map((transaction) => {
                                    const amount = Number(transaction.amount);

                                    let amountClass = "text-secondary";

                                    if (amount > 0) {
                                        amountClass = "text-success";
                                    }

                                    if (amount < 0) {
                                        amountClass = "text-danger";
                                    }

                                    return (
                                        <tr key={transaction.id}>
                                            <td>
                                                <strong>
                                                    {getTransactionName(
                                                        transaction.type,
                                                    )}
                                                </strong>

                                                {transaction.description && (
                                                    <div className="small text-muted">
                                                        {
                                                            transaction.description
                                                        }
                                                    </div>
                                                )}
                                            </td>

                                            <td>
                                                {formatDate(
                                                    transaction.createdAt,
                                                )}
                                            </td>

                                            <td className={amountClass}>
                                                <strong>
                                                    {formatAmount(amount)} BAWA
                                                </strong>
                                            </td>

                                            <td>
                                                <span className="badge text-bg-success">
                                                    {transaction.status}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default WalletTransactions;
