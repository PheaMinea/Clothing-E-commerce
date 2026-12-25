"""Apply checked-in, additive MySQL SQL migrations in filename order.

Run manually from backend after reviewing the target database:
    python run_migrations.py

The application never invokes this script on import or startup.
"""
from pathlib import Path

from sqlalchemy import text

from app.database import engine


MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"
EXPECTED_DATABASE = "ecommerce_db"


def statements_from(path: Path):
    lines = [line for line in path.read_text(encoding="utf-8").splitlines()
             if not line.lstrip().startswith("--")]
    statements = []
    for statement in "\n".join(lines).split(";"):
        statement = statement.strip()
        if not statement or statement.upper().startswith("USE "):
            continue
        statements.append(statement)
    return statements


def main():
    with engine.connect() as connection:
        database_name = connection.execute(text("SELECT DATABASE()")).scalar()
        if database_name != EXPECTED_DATABASE:
            raise RuntimeError("Migration refused: connected database is not ecommerce_db")
        connection.commit()

        connection.exec_driver_sql(
            "CREATE TABLE IF NOT EXISTS schema_migrations ("
            "version VARCHAR(255) NOT NULL PRIMARY KEY, "
            "applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB"
        )
        connection.commit()

        applied = set(connection.execute(text("SELECT version FROM schema_migrations")).scalars())
        connection.commit()
        for path in sorted(MIGRATIONS_DIR.glob("[0-9][0-9][0-9]_*.sql")):
            version = path.name
            if version in applied:
                continue
            # The existing migrations use CREATE TABLE IF NOT EXISTS. If a
            # process stops mid-file, rerunning safely resumes those statements.
            for statement in statements_from(path):
                connection.exec_driver_sql(statement)
            connection.commit()
            connection.execute(
                text("INSERT INTO schema_migrations (version) VALUES (:version)"),
                {"version": version},
            )
            connection.commit()
            print(f"Applied {version}")
        print("Migrations complete.")


if __name__ == "__main__":
    main()
