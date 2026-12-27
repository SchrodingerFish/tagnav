package com.tagnav.backend.mapper;

import com.tagnav.backend.entity.Category;
import com.tagnav.backend.entity.Tag;
import com.tagnav.backend.entity.User;
import org.apache.ibatis.builder.xml.XMLMapperBuilder;
import org.apache.ibatis.datasource.unpooled.UnpooledDataSource;
import org.apache.ibatis.exceptions.PersistenceException;
import org.apache.ibatis.io.Resources;
import org.apache.ibatis.mapping.Environment;
import org.apache.ibatis.session.Configuration;
import org.apache.ibatis.session.SqlSession;
import org.apache.ibatis.session.SqlSessionFactoryBuilder;
import org.apache.ibatis.transaction.jdbc.JdbcTransactionFactory;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

@EnabledIfEnvironmentVariable(named = "TAGNAV_TEST_JDBC_URL", matches = ".+")
class WriteMapperTest {
    private SqlSession openSession(String... mapperPaths) throws Exception {
        var dataSource = new UnpooledDataSource("org.postgresql.Driver",
                System.getenv("TAGNAV_TEST_JDBC_URL"), "postgres", System.getenv("TAGNAV_TEST_DB_PASSWORD"));
        var config = new Configuration(new Environment("test", new JdbcTransactionFactory(), dataSource));
        for (String path : mapperPaths) {
            try (var xml = Resources.getResourceAsStream(path)) {
                new XMLMapperBuilder(xml, config, path, config.getSqlFragments()).parse();
            }
        }

        return new SqlSessionFactoryBuilder().build(config).openSession(false);
    }

    @Test
    void cursorContinuesThroughEqualTimestampsWithBothFilters() throws Exception {
        try (var session = openSession("mapper/TagMapper.xml")) {
            try (var statement = session.getConnection().createStatement();
                 var schema = Resources.getResourceAsStream("db/migration/V1__init_schema.sql");
                 var indexes = Resources.getResourceAsStream("db/migration/V6__tag_page_indexes.sql")) {
                statement.execute("CREATE SCHEMA tagnav_page_test");
                statement.execute("SET LOCAL search_path TO tagnav_page_test");
                statement.execute(new String(schema.readAllBytes(), StandardCharsets.UTF_8));
                statement.execute(new String(indexes.readAllBytes(), StandardCharsets.UTF_8));
                statement.execute("""
                        INSERT INTO tags (title, url, category_id, description)
                        SELECT 'Item ' || i, 'https://example.org', CASE WHEN i <= 26 THEN 1 END,
                               CASE WHEN i = 26 THEN '1000' ELSE '100%' END
                        FROM generate_series(1, 27) i
                        """);
                var mapper = session.getMapper(TagMapper.class);
                var first = mapper.findPage(1L, "100\\%", null, null, 25);
                assertEquals(25, first.size());
                assertEquals(25L, first.get(0).getId());
                Tag last = first.get(23);
                var rest = mapper.findPage(1L, "100\\%", last.getCreatedAt(), last.getId(), 25);
                assertEquals(1, rest.size());
                assertEquals(1L, rest.get(0).getId());
                assertEquals(27L, mapper.findPage(null, null, null, null, 25).get(0).getId());
            } finally {
                session.rollback(true);
            }
        }
    }

    @Test
    void userPagesSkipGapsAndMatchOnlyTheExactUsernameIgnoringCase() throws Exception {
        try (var session = openSession("mapper/UserMapper.xml")) {
            try (var statement = session.getConnection().createStatement();
                 var schema = Resources.getResourceAsStream("db/migration/V4__users_and_sessions.sql")) {
                statement.execute("CREATE SCHEMA tagnav_user_page_test");
                statement.execute("SET LOCAL search_path TO tagnav_user_page_test");
                statement.execute(new String(schema.readAllBytes(), StandardCharsets.UTF_8));
                statement.execute("""
                        INSERT INTO users (id, username, password_hash)
                        SELECT i * 2, 'User_' || i, 'private' FROM generate_series(1, 23) i
                        """);
                var mapper = session.getMapper(UserMapper.class);
                var first = mapper.findPage(null, null, 21);
                assertEquals(21, first.size());
                assertNull(first.get(0).getPasswordHash());
                var rest = mapper.findPage(first.get(19).getId(), null, 21);
                assertEquals(3, rest.size());
                assertEquals(42L, rest.get(0).getId());
                assertEquals(46L, rest.get(2).getId());
                var match = mapper.findPage(null, "uSER_2", 21);
                assertEquals(1, match.size());
                assertEquals(4L, match.get(0).getId());
                assertEquals(0, mapper.findPage(4L, "User_2", 21).size());
            } finally {
                session.rollback(true);
            }
        }
    }

    @Test
    void userWritesReturnPublicFieldsAndOnlyChangePasswordsOnRequest() throws Exception {
        try (var session = openSession("mapper/UserMapper.xml")) {
            try (var statement = session.getConnection().createStatement();
                 var schema = Resources.getResourceAsStream("db/migration/V4__users_and_sessions.sql")) {
                statement.execute("CREATE SCHEMA tagnav_user_test");
                statement.execute("SET LOCAL search_path TO tagnav_user_test");
                statement.execute(new String(schema.readAllBytes(), StandardCharsets.UTF_8));
                var users = session.getMapper(UserMapper.class);
                User draft = new User();
                draft.setUsername("Alice");
                draft.setRole("USER");
                draft.setPasswordHash("original");
                assertNull(users.findConflictingField(draft));
                draft.setEmail("Alice@example.org");
                draft.setPhone("1234567");
                User saved = users.insert(draft);
                assertNotNull(saved.getId());
                assertNotNull(saved.getCreatedAt());
                assertNull(saved.getPasswordHash());
                assertNull(users.findConflictingField(saved));

                draft.setUsername("alice");
                assertEquals("username", users.findConflictingField(draft));
                draft.setUsername("Bob");
                draft.setEmail("alice@example.org");
                assertEquals("email", users.findConflictingField(draft));
                draft.setEmail(null);
                assertEquals("phone", users.findConflictingField(draft));
                draft.setPhone(null);
                assertNull(users.findConflictingField(draft));

                saved.setEmail(null);
                saved.setUsername("Renamed");
                assertNull(users.updateProfile(saved).getEmail());
                assertEquals("original", users.findPasswordHashForUpdate(saved.getId()));
                saved.setPasswordHash("changed");
                assertNull(users.updateProfile(saved).getPasswordHash());
                assertEquals("changed", users.findByUsername("renamed").getPasswordHash());
                assertEquals("ADMIN", users.updateRole(saved.getId(), "ADMIN").getRole());
                assertNull(users.findAll().get(0).getPasswordHash());
                saved.setId(-1L);
                assertNull(users.updateProfile(saved));
                assertNull(users.updateRole(-1L, "USER"));
            } finally {
                session.rollback(true);
            }
        }
    }

    @Test
    void writesReturnPersistedRowsAndRespectCategoryConstraints() throws Exception {
        // DDL and fixtures live only in this transaction, isolated from existing tables.
        try (var session = openSession("mapper/CategoryMapper.xml", "mapper/TagMapper.xml")) {
            try (var statement = session.getConnection().createStatement();
                 var schema = Resources.getResourceAsStream("db/migration/V1__init_schema.sql");
                 var uniqueNames = Resources.getResourceAsStream("db/migration/V5__unique_category_names.sql")) {
                statement.execute("CREATE SCHEMA tagnav_write_test");
                statement.execute("SET LOCAL search_path TO tagnav_write_test");
                statement.execute(new String(schema.readAllBytes(), StandardCharsets.UTF_8));
                statement.execute(new String(uniqueNames.readAllBytes(), StandardCharsets.UTF_8));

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
                category.setName("TOOLS");
                category.setSortOrder(null);
                Category renamed = categories.update(category);
                assertEquals("TOOLS", renamed.getName());
                assertEquals(1, renamed.getSortOrder());
                category.setSortOrder(0);
                assertEquals(0, categories.update(category).getSortOrder());

                var beforeConflict = session.getConnection().setSavepoint();
                var duplicate = assertThrows(PersistenceException.class, () -> categories.insert(input));
                assertEquals("23505", ((SQLException) duplicate.getCause()).getSQLState());
                session.getConnection().rollback(beforeConflict);
                category.setName("default");
                var conflict = assertThrows(PersistenceException.class, () -> categories.update(category));
                assertEquals("23505", ((SQLException) conflict.getCause()).getSQLState());
                session.getConnection().rollback(beforeConflict);
                assertEquals("TOOLS", categories.findById(category.getId()).getName());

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
