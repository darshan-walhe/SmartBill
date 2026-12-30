package com.BCSTech.SmartBill.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.MongoDatabaseFactory;
import org.springframework.data.mongodb.MongoTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * Enables ACID multi-document MongoDB transactions when running against a
 * replica set or MongoDB Atlas (set MONGODB_TRANSACTIONS_ENABLED=true).
 * Disabled by default so standalone local MongoDB instances work without
 * replica-set initialization.
 */
@Configuration
@EnableTransactionManagement
public class MongoTransactionConfig {

    @Bean
    @ConditionalOnProperty(name = "app.mongodb.transactions-enabled", havingValue = "true")
    public MongoTransactionManager mongoTransactionManager(MongoDatabaseFactory dbFactory) {
        return new MongoTransactionManager(dbFactory);
    }
}
