package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.Category;
import com.tagnav.backend.entity.Tag;
import org.apache.ibatis.builder.xml.XMLMapperBuilder;
import org.apache.ibatis.datasource.unpooled.UnpooledDataSource;
import org.apache.ibatis.io.Resources;
import org.apache.ibatis.mapping.Environment;
import org.apache.ibatis.session.Configuration;
import org.apache.ibatis.session.SqlSessionFactoryBuilder;
import org.apache.ibatis.transaction.jdbc.JdbcTransactionFactory;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

@EnabledIfEnvironmentVariable(named = "TAGNAV_TEST_JDBC_URL", matches = ".+")
class WriteMapperTest {
    @Test
    void writesReturnPersistedRowsAndRespectCategoryConstraints() throws Exception {
        var dataSource = new UnpooledDataSource("org.postgresql.Driver",
                System.getenv("TAGNAV_TEST_JDBC_URL"), "postgres", System.getenv("TAGNAV_TEST_DB_PASSWORD"));
        var config = new Configuration(new Environment("test", new JdbcTransactionFactory(), dataSource));
        for (String path : new String[]{"mapper/CategoryMapper.xml", "mapper/TagMapper.xml"}) {
            try (var xml = Resources.getResourceAsStream(path)) {
                new XMLMapperBuilder(xml, config, path, config.getSqlFragments()).parse();
            }
        }

        // DDL and fixtures live only in this transaction, isolated from existing tables.
        try (var session = new SqlSessionFactoryBuilder().build(config).openSession(false)) {
            try (var statement = session.getConnection().createStatement();
                 var schema = Resources.getResourceAsStream("db/migration/V1__init_schema.sql")) {
                statement.execute("CREATE SCHEMA tagnav_write_test");
                statement.execute("SET LOCAL search_path TO tagnav_write_test");
                statement.execute(new String(schema.readAllBytes(), StandardCharsets.UTF_8));

                var categories = session.getMapper(CategoryMapper.class);
                var tags = session.getMapper(TagMapper.class);
                Long systemId = categories.findAll().get(0).getId();
                assertEquals(0, categories.delete(systemId));
                assertNotNull(categories.findById(systemId));

                Category input = new Category();
                input.setName("Tools");
                input.setSortOrder(1);
                input.setIsSystem(false);
                Category category = categories.insert(input);
                assertNotNull(category.getId());
                assertNotNull(category.getCreatedAt());
                category.setName("Updated");
                assertEquals("Updated", categories.update(category).getName());

                Tag draft = new Tag();
                draft.setTitle("Original");
                draft.setUrl("https://example.org");
                draft.setCategoryId(category.getId());
                Tag tag = tags.insert(draft);
                assertNotNull(tag.getId());
                assertNotNull(tag.getUpdatedAt());
                assertEquals(category.getId(), tag.getCategoryId());
                tag.setTitle("Changed");
                assertEquals("Changed", tags.update(tag).getTitle());
                assertEquals(1, categories.delete(category.getId()));
                assertNull(tags.findById(tag.getId()).getCategoryId());
                assertNull(categories.update(category));
                assertEquals(1, tags.delete(tag.getId()));
                assertEquals(0, tags.delete(tag.getId()));
                assertNull(tags.update(tag));
            } finally {
                session.rollback(true);
            }
        }
    }
}
