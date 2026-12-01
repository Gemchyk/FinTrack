import React from "react"
import TotalBalance from "../components/TotalBalance/TotalBalance"
import TransactionsList from "../components/Transactions/TransactionsList"
import styles from './Overview.module.scss';

function Overview () {
    return (
        <div className={styles.overview}>
            <TotalBalance />
            <TransactionsList />
        </div>
    )
}
export default Overview
