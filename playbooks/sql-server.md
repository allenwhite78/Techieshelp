### Pick the right package: GDR or CU

- **GDR**: for instances still on the release (RTM) baseline or an earlier GDR. Security fixes only.
- **CU**: for instances that already have a Cumulative Update. It contains the security fix plus the CU's other fixes.
- Don't move from the CU path back to GDR. The KB's build table shows which package matches your current build.

### Find your build

```sql
SELECT @@VERSION;
```

Compare the build with the KB's table. See [determine the version of SQL Server](https://learn.microsoft.com/troubleshoot/sql/releases/find-my-sql-version).

### Install

- Microsoft Update or WSUS offer the package that matches the instance, or download it from the KB or the Catalog.
- Restart is often needed. Patch the passive node of an Availability Group or failover cluster first, fail over, then patch the other.
