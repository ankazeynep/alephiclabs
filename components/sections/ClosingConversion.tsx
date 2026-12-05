import Container from "@/components/layout/Container";
import CtaPair from "@/components/conversion/CtaPair";

export default function ClosingConversion() {
  return (
    <section aria-labelledby="closing-title" className="bg-bg pb-20 max-md:pb-12">
      <Container>
        <div
          className="flex flex-col gap-8 rounded-[12px] bg-light p-7 text-ink md:p-12 lg:flex-row lg:items-center lg:justify-between"
          data-reveal
        >
          <div>
            <h2 id="closing-title" className="t-h2">
              Not sure where you stand?
            </h2>
            <p className="t-body mt-3 text-[#3A3A3A]">Let&apos;s find out before you spend a dime.</p>
          </div>
          <CtaPair primary="primary-inverse" secondary="secondary-inverse" />
        </div>
      </Container>
    </section>
  );
}
