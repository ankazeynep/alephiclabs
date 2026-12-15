import Container from "@/components/layout/Container";
import CtaPair from "@/components/conversion/CtaPair";
import BookCallButton from "@/components/conversion/BookCallButton";

/** Light closing panel. Pages without the GEO audit pass audit={false} to show the call button alone. */
export default function ClosingConversion({
  title = "Not sure where you stand?",
  body = "Find out before you commit any budget.",
  audit = true,
}: {
  title?: string;
  body?: string;
  audit?: boolean;
}) {
  return (
    <section aria-labelledby="closing-title" className="bg-bg pb-20 max-md:pb-12">
      <Container>
        <div
          className="flex flex-col gap-8 rounded-[12px] bg-light p-7 text-ink md:p-12 lg:flex-row lg:items-center lg:justify-between"
          data-reveal
        >
          <div className="max-w-[620px]">
            <h2 id="closing-title" className="t-h2">
              {title}
            </h2>
            <p className="t-body mt-3 text-[#3A3A3A]">{body}</p>
          </div>
          {audit ? (
            <CtaPair primary="primary-inverse" secondary="secondary-inverse" />
          ) : (
            <BookCallButton variant="primary-inverse" className="w-full flex-none xs:w-auto" />
          )}
        </div>
      </Container>
    </section>
  );
}
