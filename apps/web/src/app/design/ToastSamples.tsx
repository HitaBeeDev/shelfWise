import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast/use-toast";

export function ToastSamples() {
  const toast = useToast();
  return (
    <>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Added to cart",
            description: "The Hobbit (Paperback)",
            variant: "success",
            action: { label: "Undo", onClick: () => undefined },
          })
        }
      >
        Show toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Couldn't update your cart",
            variant: "error",
            description: "Your change was undone.",
          })
        }
      >
        Error toast
      </Button>
    </>
  );
}
